package com.nomas.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    public void sendAlertEmail(String to, String subject, String body) {
        log.info("Sending email alert to {} with subject: {}", to, subject);
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom("noreply.nomas@gmail.com");
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("Email alert successfully sent to {}", to);
        } catch (Exception e) {
            log.warn("Could not send email alert (SMTP not configured or unreachable). Email details: \nTo: {}\nSubject: {}\nBody: {}", to, subject, body);
        }
    }
}
