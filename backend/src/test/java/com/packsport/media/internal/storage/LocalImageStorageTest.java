package com.packsport.media.internal.storage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalImageStorageTest {

    @TempDir
    Path folder;

    @Test
    void storesReadsAndDeletesAFile() {
        LocalImageStorage storage = new LocalImageStorage(folder);

        storage.put("profile_photo/a.jpg", new byte[] {1, 2, 3}, "image/jpeg");

        assertThat(Files.exists(folder.resolve("profile_photo/a.jpg"))).isTrue();
        assertThat(storage.get("profile_photo/a.jpg")).hasValueSatisfying(bytes -> assertThat(bytes).containsExactly(1, 2, 3));

        storage.delete("profile_photo/a.jpg");

        assertThat(storage.get("profile_photo/a.jpg")).isEmpty();
    }

    @Test
    void anUnknownKeyIsEmptyAndDeletingItDoesNothing() {
        LocalImageStorage storage = new LocalImageStorage(folder);

        assertThat(storage.get("profile_photo/missing.jpg")).isEmpty();
        storage.delete("profile_photo/missing.jpg");
    }

    @Test
    void neverLeavesItsFolder() {
        LocalImageStorage storage = new LocalImageStorage(folder.resolve("images"));

        assertThatThrownBy(() -> storage.get("../secret.txt")).isInstanceOf(IllegalArgumentException.class);
    }
}
