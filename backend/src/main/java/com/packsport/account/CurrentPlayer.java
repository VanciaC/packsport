package com.packsport.account;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Injects the id of the logged-in player into a controller method parameter of type
 * {@link java.util.UUID}, read from the access token (#15):
 * <pre>{@code
 * @PostMapping
 * ResponseEntity<TeamResponse> create(@CurrentPlayer UUID playerId, @RequestBody ...)
 * }</pre>
 * Every route except sign-up and login requires a valid token, so the id is always there.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface CurrentPlayer {
}
