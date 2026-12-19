package com.packsport.notification.internal.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

/** Only the known push services are called: the endpoint comes from the browser (#380). */
class PushEndpointPolicyTest {

    private final PushEndpointPolicy policy = new PushEndpointPolicy(List.of(
            "fcm.googleapis.com", "*.push.services.mozilla.com", "*.push.apple.com", "*.notify.windows.com"));

    @ParameterizedTest
    @ValueSource(strings = {
            "https://fcm.googleapis.com/fcm/send/abc:APA91b",
            "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
            "https://web.push.apple.com/QGuQyavXutnMH",
            "https://wns2-par02p.notify.windows.com/w/?token=BQYAAA"})
    void acceptsTheKnownPushServices(String endpoint) {
        assertThat(policy.check(endpoint).toString()).isEqualTo(endpoint);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "http://fcm.googleapis.com/fcm/send/abc",
            "https://localhost:8080/actuator",
            "https://169.254.169.254/latest/meta-data",
            "https://fcm.googleapis.com.evil.example/x",
            "https://evilpush.apple.com/x",
            "https://push.apple.com.evil.example/x",
            "https://user@fcm.googleapis.com/x",
            "not a url"})
    void refusesAnyOtherAddress(String endpoint) {
        assertThatIllegalArgumentException().isThrownBy(() -> policy.check(endpoint));
    }

    @Test
    void refusesEverythingWithoutAList() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new PushEndpointPolicy(null).check("https://fcm.googleapis.com/x"));
    }
}
