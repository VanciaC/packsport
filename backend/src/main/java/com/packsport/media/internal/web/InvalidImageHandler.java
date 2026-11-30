package com.packsport.media.internal.web;

import com.packsport.media.InvalidImageException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** An upload that is not an image the API accepts, wherever it is sent (profile photo...). */
@RestControllerAdvice
class InvalidImageHandler {

    @ExceptionHandler(InvalidImageException.class)
    ProblemDetail handle(InvalidImageException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        problem.setTitle("Invalid image");
        return problem;
    }
}
