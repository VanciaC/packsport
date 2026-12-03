package com.packsport.account.internal.config;

import com.packsport.account.CurrentPlayer;
import com.packsport.player.PlayerDirectory;
import org.springframework.http.HttpStatus;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

/**
 * Fills {@link CurrentPlayer} parameters with the player id from the access token's subject, as
 * long as the player has not deleted their account: an access token stays valid until it
 * expires, and must not act for them any more (US-06).
 */
@Component
class CurrentPlayerArgumentResolver implements HandlerMethodArgumentResolver {

    private final PlayerDirectory players;

    CurrentPlayerArgumentResolver(PlayerDirectory players) {
        this.players = players;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentPlayer.class) && parameter.getParameterType() == UUID.class;
    }

    @Override
    public UUID resolveArgument(
            MethodParameter parameter,
            ModelAndViewContainer mavContainer,
            NativeWebRequest webRequest,
            WebDataBinderFactory binderFactory) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken token)) {
            // Only reachable if a route using @CurrentPlayer was made public by mistake.
            throw new IllegalStateException("No logged-in player for " + parameter.getMethod());
        }
        UUID playerId = UUID.fromString(token.getToken().getSubject());
        if (players.isDeleted(playerId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "This account was deleted");
        }
        return playerId;
    }
}
