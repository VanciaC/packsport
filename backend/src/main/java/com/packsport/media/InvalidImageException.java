package com.packsport.media;

/** The upload is not an image the API accepts: wrong type, unreadable, or too large. Answered with a 400. */
public class InvalidImageException extends RuntimeException {

    public InvalidImageException(String message) {
        super(message);
    }
}
