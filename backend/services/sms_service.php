<?php
/**
 * SMS Service for sending OTPs
 * Supports Fast2SMS and Twilio (Placeholders)
 */

class SMSService {
    private $provider = 'mock'; // Options: 'mock', 'fast2sms', 'twilio'
    
    // Fast2SMS Config
    private $fast2sms_api_key = 'YOUR_FAST2SMS_KEY';
    
    // Twilio Config
    private $twilio_sid = 'YOUR_TWILIO_SID';
    private $twilio_token = 'YOUR_TWILIO_TOKEN';
    private $twilio_from = 'YOUR_TWILIO_NUMBER';

    public function sendOTP($phone, $otp) {
        $message = "Your Ola Clone login OTP is: $otp. Valid for 5 minutes.";
        
        switch ($this->provider) {
            case 'fast2sms':
                return $this->sendViaFast2SMS($phone, $message);
            case 'twilio':
                return $this->sendViaTwilio($phone, $message);
            default:
                return $this->sendViaMock($phone, $message, $otp);
        }
    }

    private function sendViaMock($phone, $message, $otp) {
        $logDir = __DIR__ . '/../logs';
        if (!is_dir($logDir)) {
            mkdir($logDir, 0777, true);
        }
        $logFile = $logDir . '/sms_logs.txt';
        $entry = date('Y-m-d H:i:s') . " | To: $phone | Message: $message | OTP: $otp\n";
        file_put_contents($logFile, $entry, FILE_APPEND);
        
        // In local development, we can also store it in a temporary session or file 
        // to help the AI/developer see it easily without checking DB.
        return true;
    }

    private function sendViaFast2SMS($phone, $message) {
        // Fast2SMS API implementation
        $url = "https://www.fast2sms.com/dev/bulkV2?authorization=" . $this->fast2sms_api_key . "&route=otp&variables_values=" . urlencode($message) . "&numbers=" . $phone;
        $response = file_get_contents($url);
        $res = json_decode($response, true);
        return isset($res['return']) && $res['return'] == true;
    }

    private function sendViaTwilio($phone, $message) {
        // Twilio API implementation (Requires curl)
        // ...
        return false; // Not fully implemented without credentials
    }
}
?>
