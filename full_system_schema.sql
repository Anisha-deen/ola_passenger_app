-- ============================================================
--  OLA CLONE — UNIFIED DATABASE SCHEMA
--  Single database: ola_clone_db
--  Covers: Driver App + Passenger App
--  Generated: 2026-04-13
-- ============================================================

CREATE DATABASE IF NOT EXISTS ola_clone_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE ola_clone_db;

-- ============================================================
-- TABLE 1: users
-- Used by: Passenger App (auth, ride booking, ride history)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id              INT             AUTO_INCREMENT PRIMARY KEY,

    -- Profile
    name            VARCHAR(100)    NOT NULL DEFAULT 'New Rider',
    phone           VARCHAR(15)     NOT NULL UNIQUE,
    email           VARCHAR(100)    DEFAULT NULL,
    profile_photo   VARCHAR(255)    DEFAULT NULL,

    -- OTP Auth (login flow)
    otp             VARCHAR(6)      DEFAULT NULL,
    otp_expiry      DATETIME        DEFAULT NULL,
    otp_attempts    TINYINT         NOT NULL DEFAULT 0,

    -- Ride OTP (4-digit code shared with driver to start a ride)
    ride_otp        VARCHAR(4)      DEFAULT NULL,

    -- JWT / Session
    auth_token      VARCHAR(512)    DEFAULT NULL,
    last_login      DATETIME        DEFAULT NULL,

    -- Timestamps
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_users_phone (phone),
    INDEX idx_users_token (auth_token(64))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE 2: drivers
-- Used by: Driver App (auth, profile, location, status, stats)
--          Passenger App (available_drivers, get_status JOIN)
-- ============================================================
CREATE TABLE IF NOT EXISTS drivers (
    id                  INT             AUTO_INCREMENT PRIMARY KEY,

    -- Profile
    name                VARCHAR(100)    DEFAULT NULL,
    phone               VARCHAR(15)     NOT NULL UNIQUE,
    email               VARCHAR(100)    DEFAULT NULL,
    profile_photo       VARCHAR(255)    DEFAULT NULL,

    -- Vehicle Info
    vehicle_type        ENUM('mini','prime','auto','bike') NOT NULL DEFAULT 'mini',
    vehicle_number      VARCHAR(20)     DEFAULT NULL,
    vehicle_model       VARCHAR(100)    DEFAULT NULL,
    vehicle_color       VARCHAR(50)     DEFAULT NULL,

    -- OTP Auth (driver login flow — 4-digit)
    otp                 VARCHAR(4)      DEFAULT NULL,
    otp_expiry          DATETIME        DEFAULT NULL,
    otp_attempts        TINYINT         NOT NULL DEFAULT 0,

    -- Token / Session
    auth_token          VARCHAR(255)    DEFAULT NULL,
    last_login          DATETIME        DEFAULT NULL,

    -- Approval & Verification
    is_verified         TINYINT(1)      NOT NULL DEFAULT 0,   -- 1 = admin approved
    is_available        TINYINT(1)      NOT NULL DEFAULT 1,   -- 1 = accepting rides

    -- Online Status
    -- Values: 'offline' | 'online' | 'riding'
    status              ENUM('offline','online','riding') NOT NULL DEFAULT 'offline',

    -- Real-time Location (updated frequently via update_location.php)
    current_lat         DECIMAL(10,7)   DEFAULT NULL,
    current_lng         DECIMAL(10,7)   DEFAULT NULL,

    -- Lifetime Stats (denormalized for fast dashboard reads)
    -- These are also dynamically computed from `rides` in several APIs
    total_trips         INT             NOT NULL DEFAULT 0,
    total_earnings      DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    total_online_time   INT             NOT NULL DEFAULT 0,   -- in seconds

    -- Timestamps
    created_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_drivers_phone    (phone),
    INDEX idx_drivers_token    (auth_token(64)),
    INDEX idx_drivers_status   (status),
    INDEX idx_drivers_location (current_lat, current_lng)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE 3: driver_documents
-- Used by: Driver App (upload_document.php, get_profile.php)
-- Stores: profile_photo, license, rc_book, insurance, etc.
-- ============================================================
CREATE TABLE IF NOT EXISTS driver_documents (
    id          INT             AUTO_INCREMENT PRIMARY KEY,
    driver_id   INT             NOT NULL,

    -- Document type (e.g. 'profile_photo', 'license', 'rc_book', 'insurance')
    doc_type    VARCHAR(50)     NOT NULL,

    -- Relative path: 'uploads/driver_1_license_1712345678.jpg'
    doc_url     VARCHAR(255)    NOT NULL,

    -- Verification status by admin
    -- Values: 'pending' | 'approved' | 'rejected'
    status      ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',

    uploaded_at TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_driver_doctype (driver_id, doc_type),
    CONSTRAINT fk_docdrivers FOREIGN KEY (driver_id)
        REFERENCES drivers(id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_driver_documents_driver (driver_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE 4: rides
-- Used by: BOTH apps — the central shared table
-- Driver App : get_requests, accept, update_status, get_current,
--              get_summary, earnings dashboard, ratings join
-- Passenger App: request_ride, get_status, get_ride_status,
--                cancel_ride, history, update_ride_status,
--                payments join
-- ============================================================
CREATE TABLE IF NOT EXISTS rides (
    id              INT             AUTO_INCREMENT PRIMARY KEY,

    -- Participants
    user_id         INT             NOT NULL,
    driver_id       INT             DEFAULT NULL,   -- NULL until a driver accepts

    -- Pickup Location
    pickup_lat      DECIMAL(10,7)   NOT NULL,
    pickup_lng      DECIMAL(10,7)   NOT NULL,
    pickup_address  VARCHAR(500)    NOT NULL,

    -- Drop-off Location
    drop_lat        DECIMAL(10,7)   NOT NULL,
    drop_lng        DECIMAL(10,7)   NOT NULL,
    drop_address    VARCHAR(500)    NOT NULL,

    -- Vehicle & Pricing
    vehicle_type    ENUM('mini','prime','auto','bike') NOT NULL DEFAULT 'mini',
    fare            DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    distance        DECIMAL(8,2)    NOT NULL DEFAULT 0.00,   -- km
    eta_minutes     INT             NOT NULL DEFAULT 0,

    -- OTP to start the ride (from users.ride_otp at booking time)
    otp             VARCHAR(4)      DEFAULT NULL,

    -- Ride Lifecycle Status
    -- requested → accepted → arrived → in_progress → completed
    --                                               → cancelled
    -- (Note: passenger update_ride_status.php also uses 'ongoing' as alias for in_progress)
    status          ENUM(
                        'requested',
                        'accepted',
                        'arrived',
                        'in_progress',
                        'ongoing',
                        'completed',
                        'cancelled'
                    ) NOT NULL DEFAULT 'requested',

    -- Payment Status (updated by payments flow)
    payment_status  ENUM('pending','paid','failed') NOT NULL DEFAULT 'pending',

    -- Timestamps
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    completed_at    DATETIME        DEFAULT NULL,
    updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_ride_user   FOREIGN KEY (user_id)
        REFERENCES users(id)   ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ride_driver FOREIGN KEY (driver_id)
        REFERENCES drivers(id) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX idx_rides_user        (user_id),
    INDEX idx_rides_driver      (driver_id),
    INDEX idx_rides_status      (status),
    INDEX idx_rides_vehicle     (vehicle_type),
    INDEX idx_rides_created     (created_at),
    INDEX idx_rides_completed   (completed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE 5: ratings
-- Used by: Driver App (submit_rating — rated_by='driver',
--                       get_driver_rating — rated_by='passenger')
--          Passenger App (submit_rating — rated_by='passenger',
--                         get_status subquery for driver_rating)
-- ============================================================
CREATE TABLE IF NOT EXISTS ratings (
    id          INT             AUTO_INCREMENT PRIMARY KEY,
    ride_id     INT             NOT NULL,

    -- 1–5 star rating
    rating      TINYINT         NOT NULL,

    -- Comma-separated tags (e.g. 'safe_driving,polite')
    tags        TEXT            DEFAULT NULL,

    -- Free-text review
    feedback    TEXT            DEFAULT NULL,

    -- Who is rating whom:
    --   'passenger' = passenger rated the driver
    --   'driver'    = driver rated the passenger
    rated_by    ENUM('passenger','driver') NOT NULL DEFAULT 'passenger',

    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

    -- Only one rating per ride per side
    UNIQUE KEY uq_ride_ratedby (ride_id, rated_by),

    CONSTRAINT fk_rating_ride FOREIGN KEY (ride_id)
        REFERENCES rides(id) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_ratings_ride (ride_id),

    CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE 6: payments
-- Used by: Passenger App (process_payment.php,
--                          update_payment_status.php)
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
    id              INT             AUTO_INCREMENT PRIMARY KEY,
    ride_id         INT             NOT NULL,

    -- Amount paid (should match rides.fare)
    amount          DECIMAL(10,2)   NOT NULL,

    -- Payment method: 'cash' | 'upi' | 'card' | 'wallet'
    payment_method  VARCHAR(30)     NOT NULL DEFAULT 'cash',

    -- Payment status: 'pending' | 'completed' | 'failed' | 'refunded'
    status          ENUM('pending','completed','failed','refunded')
                                    NOT NULL DEFAULT 'pending',

    -- Gateway / manual transaction reference
    transaction_id  VARCHAR(100)    DEFAULT NULL,

    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_payment_ride FOREIGN KEY (ride_id)
        REFERENCES rides(id) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_payments_ride   (ride_id),
    INDEX idx_payments_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- QUICK REFERENCE — COLUMN → API MAPPING
-- ============================================================
--
-- users
--   .id              → request_ride (user_id), history, get_current JOIN, get_summary JOIN
--   .name            → get_requests (user_name), get_current (user_name), get_summary (user_name)
--   .phone           → send_otp, verify_otp (passenger), get_current (user_phone)
--   .otp             → send_otp, verify_otp
--   .otp_expiry      → verify_otp
--   .otp_attempts    → verify_otp (security lock)
--   .ride_otp        → request_ride (seeded at INSERT), send_otp (seeded at new user INSERT)
--   .auth_token      → (passenger JWT payload, not stored server-side currently)
--   .last_login      → (set on successful verify_otp)
--
-- drivers
--   .id              → rides.driver_id FK, accept, update_status, get_current, ratings JOIN
--   .phone           → send_otp (driver), verify_otp (driver)
--   .name            → history (driver_name), get_status (driver_name)
--   .email           → get_driver
--   .vehicle_type    → get_requests (filter), accept (match check), request_ride (insert)
--   .vehicle_number  → history (vehicle_number), get_status (vehicle_number)
--   .otp             → send_otp (driver 4-digit), verify_otp (driver)
--   .otp_expiry      → verify_otp (driver)
--   .otp_attempts    → verify_otp (driver security lock)
--   .auth_token      → verifyAuth() → Bearer token in all protected driver APIs
--   .last_login      → verify_otp (driver) sets on success
--   .is_verified     → verify_otp response, used for routing in Driver App
--   .is_available    → request_ride (WHERE is_available=1) for dispatch
--   .status          → toggle_status, accept (→ 'riding'), update_status (→ 'online'/'offline')
--                       get_requests (WHERE status='online')
--   .current_lat     → update_location, request_ride Haversine dispatch, get_status (driver_lat)
--   .current_lng     → update_location, request_ride Haversine dispatch, get_status (driver_lng)
--   .total_trips     → get_profile, get_driver, update_status (incremented on complete)
--   .total_earnings  → get_profile, get_driver, update_status (incremented on complete)
--   .total_online_time → update_online_time, get_profile, get_driver, earnings dashboard
--   .profile_photo   → upload_document (synced), get_profile
--
-- driver_documents
--   .driver_id       → get_profile, get_driver, upload_document
--   .doc_type        → upload_document ('profile_photo', 'license', etc.)
--   .doc_url         → get_profile (profile_photo), get_driver
--   .status          → get_profile (shows doc verification state)
--
-- rides
--   .id              → accept, update_status, get_current, get_summary, ratings FK, payments FK
--   .user_id         → history, get_status, cancel_ride integrity
--   .driver_id       → accept (assigned), cancel_ride (notify), get_current, history JOIN
--   .pickup_*/drop_* → request_ride (INSERT), get_summary, get_status
--   .vehicle_type    → get_requests (driver filter), accept (vehicle match)
--   .fare            → get_summary, earnings dashboard SUM, get_ride_status, payments.amount
--   .distance        → get_summary, get_ride_status
--   .eta_minutes     → get_ride_status, request_ride response
--   .otp             → update_status (in_progress OTP verify from driver side)
--   .status          → ALL ride lifecycle APIs
--   .payment_status  → get_ride_status, update_payment_status
--   .completed_at    → earnings dashboard (DATE filter), update_status (set CURRENT_TIMESTAMP)
--
-- ratings
--   .ride_id         → submit_rating (both apps), get_driver_rating JOIN, get_status subquery
--   .rating          → AVG() for driver rating in get_profile, get_driver_rating, get_status
--   .tags            → submit_rating (passenger tags)
--   .feedback        → submit_rating (both apps)
--   .rated_by        → 'passenger' for driver rating queries, 'driver' from driver submit
--
-- payments
--   .ride_id         → process_payment, update_payment_status
--   .amount          → process_payment
--   .payment_method  → process_payment ('cash','upi','card','wallet')
--   .status          → process_payment (→ 'completed'), update_payment_status
--   .transaction_id  → process_payment (auto-generated 'TXN_' + time() if not provided)
-- ============================================================
