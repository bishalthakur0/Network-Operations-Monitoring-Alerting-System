package com.nomas.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class TelegramService {

    public void sendTelegramAlert(String message) {
        log.info("Sending Telegram Notification: {}", message);
        // This is a stub that prints to logs. To enable:
        // You would invoke Telegram Bot API: https://api.telegram.org/bot<token>/sendMessage?chat_id=<id>&text=<text>
    }
}
