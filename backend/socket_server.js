const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.json());

const PORT = 3000;

// State to manage ride requests
const rideQueues = {};    // rideId -> [driverId, driverId, ...] (all remaining)
const notifiedDrivers = {}; // rideId -> [driverId, driverId, ...] (currently notified)
const rideTimers = {};    // rideId -> TimeoutObject
const rideData = {};      // rideId -> { ride_details }
const assignedRides = {};    // rideId -> driverId (for Case 1)

// 🔥 SOCKET CONNECTION
io.on('connection', (socket) => {
  socket.on("join_ride_room", (data) => {
    const room = "ride_" + data.ride_id;
    socket.join(room);
    console.log(`[SOCKET] Socket ${socket.id} joined room: ${room}`);
  });

  // Drivers join their unique room (Universal listener name)
  socket.on("register_driver", (data) => {
    const driverId = data.driver_id || data; // handle both object and primitive
    const room = "driver_" + driverId;
    socket.join(room);
    console.log(`Driver ${driverId} REGISTERED room: ${room}`);
  });

  // Drivers join their unique room to receive personal ride requests
  socket.on("join_driver_room", (data) => {
    const room = "driver_" + data.driver_id;
    socket.join(room);
    console.log(`Driver ${data.driver_id} joined room: ${room}`);
  });

  // Passengers join their ride-specific room
  socket.on("join_passenger_room", (data) => {
    const room = "passenger_" + data.ride_id;
    socket.join(room);
    console.log(`Passenger joined room: ${room}`);
  });

  socket.on("accept_ride", (data) => {
    const { ride_id, driver_id } = data;
    console.log(`Driver ${driver_id} ACCEPTED ride: ${ride_id}`);
    
    // 1. Check if ride is still available (already assigned check)
    if (!rideQueues[ride_id] && !notifiedDrivers[ride_id]) {
      console.log(`[SOCKET] Ride ${ride_id} assignment attempted but ride is unavailable (already assigned or cancelled).`);
      return;
    }

    // 2. Stop the search and clear timers
    if (rideTimers[ride_id]) {
      clearTimeout(rideTimers[ride_id]);
      delete rideTimers[ride_id];
    }

    // 3. Notify other drivers in the current batch to cancel
    const others = notifiedDrivers[ride_id] || [];
    others.forEach(id => {
      if (id !== driver_id) {
        console.log(`Cancelling for other driver_${id}`);
        io.to(`driver_${id}`).emit("ride_cancelled", { ride_id, message: "Ride assigned to another driver" });
      }
    });

    // 4. Record the assignment for cancellation logic
    assignedRides[ride_id] = driver_id;

    // 5. Cleanup search state
    delete rideQueues[ride_id];
    delete notifiedDrivers[ride_id];
    delete rideData[ride_id];

    io.emit("ride_assigned", data); // Inform passenger/others
  });

  socket.on("reject_ride", (data) => {
    const { ride_id, driver_id } = data;
    console.log(`Driver ${driver_id} REJECTED ride: ${ride_id}`);
    
    // Stop current timer and send to next driver immediately
    if (rideTimers[ride_id]) {
      clearTimeout(rideTimers[ride_id]);
      sendNextDriver(ride_id);
    }
  });

  socket.on("ride_started", (data) => {
    const { ride_id } = data;
    console.log("Ride started:", ride_id);
    io.to("ride_" + ride_id).emit("ride_started", data);
  });

  // 🔥 Driver notifies completion directly via socket (fast path)
  socket.on("ride_completed_client", (data) => {
    const { ride_id, driver_id } = data;
    console.log(`[SOCKET] Ride completed by driver ${driver_id} for ride ${ride_id}`);
    const payload = { ride_id, driver_id };
    io.to("ride_" + ride_id).emit("ride_completed", payload);
    io.to("ride_" + ride_id).emit("rideEnded", payload);
    // Cleanup assignment tracking
    delete assignedRides[ride_id];
  });
  // 🔥 Passenger confirms payment directly via socket (fast path)
  socket.on("confirmPayment", (data) => {
    const { ride_id } = data;
    const driver_id = assignedRides[ride_id];
    console.log(`[SOCKET] Payment confirmed for ride ${ride_id}, notifying driver ${driver_id || 'unknown'}`);
    
    const payload = { ride_id, status: 'paid' };
    io.to("ride_" + ride_id).emit("paymentConfirmed", payload);
    
    if (driver_id) {
      io.to("driver_" + driver_id).emit("paymentConfirmed", payload);
    }
  });

  socket.on("cancelRide", (data) => {
    const { ride_id, user_name } = data;
    
    // Idempotency check: If no trace of ride, don't re-cancel
    if (!assignedRides[ride_id] && !rideQueues[ride_id] && !notifiedDrivers[ride_id]) {
      console.log(`[SOCKET] Ride ${ride_id} already cancelled or doesn't exist. Skipping.`);
      return;
    }

    const driver_id = assignedRides[ride_id];

    console.log(`[SOCKET] Cancel request for Ride: ${ride_id}. Assigned Driver: ${driver_id || 'None (Case 2)'}`);

    const payload = {
      ride_id,
      user_name,
      message: "Passenger cancelled the ride"
    };

    if (driver_id) {
      // CASE 1: Assigned Driver exists
      console.log(`[CASE 1] Emitting rideCancelled (SOCKET) to driver_${driver_id} and passenger_${ride_id}`);
      io.to("driver_" + driver_id).emit("rideCancelled", payload);
      io.to("passenger_" + ride_id).emit("rideCancelled", payload);
    } else {
      // CASE 2: No driver assigned yet
      console.log(`[CASE 2] Emitting rideCancelled (SOCKET) ONLY to passenger_${ride_id}`);
      io.to("passenger_" + ride_id).emit("rideCancelled", payload);

      // 🔥 ALSO notify drivers who were currently seeing the offer
      const pendingDrivers = notifiedDrivers[ride_id] || [];
      if (pendingDrivers.length > 0) {
        console.log(`[CASE 2] Clearing stale offers for ${pendingDrivers.length} drivers`);
        pendingDrivers.forEach(id => {
          io.to(`driver_${id}`).emit("ride_cancelled", { ride_id, message: "Ride was cancelled by passenger" });
        });
      }
    }

    // CLEANUP ALL RELATED STATE
    if (rideTimers[ride_id]) clearTimeout(rideTimers[ride_id]);
    delete rideQueues[ride_id];
    delete notifiedDrivers[ride_id];
    delete rideTimers[ride_id];
    delete rideData[ride_id];
    delete assignedRides[ride_id];
    console.log(`[SOCKET] Cleanup completed for ride ${ride_id}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

app.get("/cancel-ride", (req, res) => {
  const { ride_id, user_name, driver_id } = req.query;

  console.log(`[BACKEND] Cancel request received - Ride: ${ride_id}, Driver: ${driver_id || 'None'}`);

  const payload = {
    ride_id,
    user_name,
    message: "Passenger cancelled the ride"
  };

  // 1. Notify the specific driver if provided
  if (driver_id) {
    console.log(`[BACKEND] Emitting rideCancelled to driver_${driver_id}`);
    io.to("driver_" + driver_id).emit("rideCancelled", payload);
  }

  // 2. Notify the ride room (for passenger app/others) - Unifying to rideCancelled
  io.to("passenger_" + ride_id).emit("rideCancelled", payload);

  // 3. 🔥 If this is Case 2 (No driver assigned yet), notify any pending drivers in the batch
  if (!driver_id) {
    const pendingDrivers = notifiedDrivers[ride_id] || [];
    if (pendingDrivers.length > 0) {
      console.log(`[BACKEND] Clearing stale offers for ${pendingDrivers.length} drivers`);
      pendingDrivers.forEach(id => {
        io.to(`driver_${id}`).emit("ride_cancelled", { ride_id, message: "Ride was cancelled by passenger" });
      });
    }
  }

  res.send(`cancel emitted to room passenger_${ride_id} and driver_${driver_id || 'none'}`);
});

app.get("/accept-ride", (req, res) => {
  const { ride_id, driver_id } = req.query;
  console.log(`[HTTP] Assignment registered: Ride ${ride_id} -> Driver ${driver_id}`);
  assignedRides[ride_id] = driver_id;
  res.send({ status: "success", ride_id, driver_id });
});

app.get("/ride-started", (req, res) => {
  const { ride_id } = req.query;
  console.log("Ride started (HTTP):", ride_id);
  io.to("ride_" + ride_id).emit("ride_started", { ride_id });
  res.send("ride started emitted to room ride_" + ride_id);
});

app.get("/ride-completed", (req, res) => {
  const { ride_id } = req.query;

  console.log("Ride completed:", ride_id);

  io.to("ride_" + ride_id).emit("ride_completed", { ride_id });
  io.to("ride_" + ride_id).emit("rideEnded", { ride_id });
  res.send("ride completed emitted to room ride_" + ride_id);
});

app.get("/payment-completed", (req, res) => {
  const { ride_id } = req.query;

  console.log(`[PAYMENT] Received payment confirmation for ride: ${ride_id}`);

  const room = "ride_" + ride_id;
  io.to(room).emit("payment_update", {
    status: "paid"
  });
  io.to(room).emit("paymentConfirmed", {
    ride_id: ride_id,
    status: "paid"
  });

  console.log(`[SOCKET] Emitted paymentConfirmed to room: ${room}`);

  res.send(`payment_completed emitted to room ${room}`);
});

// 🔥 SEQUENTIAL DISPATCH ENDPOINT
app.post("/request-ride", (req, res) => {
  const { ride_id, drivers, ride_details } = req.body;

  if (!ride_id || !drivers || !Array.isArray(drivers)) {
    return res.status(400).send("Invalid request payload");
  }

  console.log(`Starting parallel dispatch for ride ${ride_id} with ${drivers.length} drivers`);

  rideQueues[ride_id] = [...drivers];
  notifiedDrivers[ride_id] = [];
  rideData[ride_id] = ride_details;

  sendNextBatch(ride_id);

  res.send({ status: "dispatch_started", ride_id });
});

function sendNextBatch(ride_id) {
  const queue = rideQueues[ride_id];
  const details = rideData[ride_id];

  if (!queue || queue.length === 0) {
    if (notifiedDrivers[ride_id] && notifiedDrivers[ride_id].length === 0) {
      console.log(`No more drivers left for ride ${ride_id}`);
      delete rideQueues[ride_id];
      delete notifiedDrivers[ride_id];
      delete rideData[ride_id];
      io.emit("no_drivers_found", { ride_id });
    }
    return;
  }

  // Take the next 3 drivers
  const batch = queue.splice(0, 3);
  notifiedDrivers[ride_id] = batch;

  console.log(`Notifying batch of drivers: ${batch.join(', ')} for ride ${ride_id}`);

  batch.forEach(driverId => {
    io.to(`driver_${driverId}`).emit("new_ride", {
      ride_id,
      ...details
    });
  });

  // Set 15 second timeout for batch expansion
  rideTimers[ride_id] = setTimeout(() => {
    console.log(`Batch timeout reached for ride ${ride_id}, expanding search`);
    sendNextBatch(ride_id);
  }, 15000);
}

// 🔥 START SERVER
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Socket.IO server running on port ${PORT}`);
});