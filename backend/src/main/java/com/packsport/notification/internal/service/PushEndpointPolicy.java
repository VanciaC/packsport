package com.packsport.notification.internal.service;

import java.net.URI;
import java.util.List;
import java.util.Locale;

/**
 * Which push endpoints the API agrees to call (#380). The endpoint comes from the browser, i.e.
 * from whoever calls the API: only https URLs of the known push services pass, so nobody can make
 * the server call an address of their choice (an internal service, for instance).
 *
 * @param allowedHosts exact hosts, or {@code *.example.com} for any sub-domain of example.com
 */
record PushEndpointPolicy(List<String> allowedHosts) {

    PushEndpointPolicy {
        allowedHosts = allowedHosts == null ? List.of() : List.copyOf(allowedHosts);
    }

    /** @throws IllegalArgumentException if the endpoint is not one we call */
    URI check(String endpoint) {
        URI uri;
        try {
            uri = URI.create(endpoint.strip());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("The push endpoint is not a URL");
        }
        String host = uri.getHost();
        if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null || uri.getUserInfo() != null
                || !allowed(host.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Unknown push service");
        }
        return uri;
    }

    private boolean allowed(String host) {
        return allowedHosts.stream().map(pattern -> pattern.toLowerCase(Locale.ROOT)).anyMatch(pattern ->
                pattern.startsWith("*.") ? host.endsWith(pattern.substring(1)) : host.equals(pattern));
    }
}
