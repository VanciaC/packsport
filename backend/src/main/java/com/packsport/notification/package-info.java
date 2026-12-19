/**
 * Notifications pushed to the players' devices (#372). For now Web Push to the PWA (#380): the
 * devices a player registered, the categories they want, and the sending itself, encrypted for
 * each browser (RFC 8291) and signed by the server (VAPID, RFC 8292).
 *
 * <p>
 * The other modules never call it: from #382 it listens to their events and decides what is worth
 * a push, like a Laravel listener sending a Notification through the WebPush channel.
 */
package com.packsport.notification;
