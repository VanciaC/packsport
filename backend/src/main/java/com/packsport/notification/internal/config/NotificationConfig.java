package com.packsport.notification.internal.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * {@code @EnableAsync}: the pushes caused by an action leave on another thread (#382), so a slow
 * push service never delays the player who acted.
 */
@Configuration
@EnableAsync
@EnableConfigurationProperties(PushProperties.class)
class NotificationConfig {
}
