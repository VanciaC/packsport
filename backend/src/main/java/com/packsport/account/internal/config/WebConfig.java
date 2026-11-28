package com.packsport.account.internal.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;

/** Registers the {@code @CurrentPlayer} resolver with Spring MVC. */
@Configuration
class WebConfig implements WebMvcConfigurer {

    private final CurrentPlayerArgumentResolver currentPlayerResolver;

    WebConfig(CurrentPlayerArgumentResolver currentPlayerResolver) {
        this.currentPlayerResolver = currentPlayerResolver;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(currentPlayerResolver);
    }
}
