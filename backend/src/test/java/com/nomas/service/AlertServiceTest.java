package com.nomas.service;

import com.nomas.model.Alert;
import com.nomas.model.Host;
import com.nomas.repository.AlertRepository;
import com.nomas.websocket.NomasWebSocketHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AlertServiceTest {

    @Mock
    private AlertRepository alertRepository;
    @Mock
    private MailService mailService;
    @Mock
    private TelegramService telegramService;
    @Mock
    private NomasWebSocketHandler webSocketHandler;
    @Mock
    private IncidentService incidentService;
    @Mock
    private AutomationService automationService;

    @InjectMocks
    private AlertService alertService;

    private Host testHost;

    @BeforeEach
    public void setUp() {
        testHost = Host.builder()
                .id(1L)
                .name("Test Web Server")
                .ipAddress("127.0.0.1")
                .environment("PRODUCTION")
                .status("ONLINE")
                .monitorPing(true)
                .build();
    }

    @Test
    public void testTriggerAlert_InfoSeverity() {
        when(alertRepository.findByIsResolvedFalseOrderByTimestampDesc())
                .thenReturn(Collections.emptyList());
        
        when(alertRepository.save(any(Alert.class))).thenAnswer(invocation -> {
            Alert a = invocation.getArgument(0);
            a.setId(100L);
            return a;
        });

        Alert result = alertService.triggerAlert(testHost, "INFO", "Latency spike detected");

        assertNotNull(result);
        assertEquals(100L, result.getId());
        assertEquals("INFO", result.getSeverity());
        assertEquals("Latency spike detected", result.getMessage());
        assertEquals(testHost, result.getHost());

        verify(mailService, times(1)).sendAlertEmail(eq("admin@company.com"), anyString(), anyString());
        verify(telegramService, times(1)).sendTelegramAlert(anyString());
        verify(webSocketHandler, times(1)).broadcast(any());
        // Verify incident not created for INFO alert
        verifyNoInteractions(incidentService);
        verifyNoInteractions(automationService);
    }

    @Test
    public void testTriggerAlert_CriticalSeverity() {
        when(alertRepository.findByIsResolvedFalseOrderByTimestampDesc())
                .thenReturn(Collections.emptyList());
        
        when(alertRepository.save(any(Alert.class))).thenAnswer(invocation -> {
            Alert a = invocation.getArgument(0);
            a.setId(200L);
            return a;
        });

        Alert result = alertService.triggerAlert(testHost, "CRITICAL", "Host is unreachable");

        assertNotNull(result);
        assertEquals(200L, result.getId());
        assertEquals("CRITICAL", result.getSeverity());

        // Verify Incident is created automatically
        verify(incidentService, times(1)).createIncident(eq(testHost), any(Alert.class));
        // Verify Auto-remediation script is fired (since monitorHttp/monitorDatabase are false, defaults to clear-temp-files)
        verify(automationService, times(1)).triggerRemediation(eq(testHost), eq("clear-temp-files"));
    }
}
