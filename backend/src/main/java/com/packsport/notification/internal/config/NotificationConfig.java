package com.packsport.notification.internal.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * {@code @EnableAsync}: the pushes caused by an action leave on another thread (#382), so a slow
 * push service never delays the player who acted. {@code @EnableScheduling}: the periodic check of
 * the news no action announces.
 */
@Configuration
@EnableAsync
@EnableScheduling
@EnableConfigurationProperties(PushProperties.class)
class NotificationConfig {
}
