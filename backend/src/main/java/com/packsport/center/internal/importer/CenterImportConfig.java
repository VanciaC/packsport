package com.packsport.center.internal.importer;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(CenterImportProperties.class)
class CenterImportConfig {
}
