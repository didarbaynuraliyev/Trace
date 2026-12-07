package dev.trace.common;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> notFound(ResourceNotFoundException e) {
        return error(HttpStatus.NOT_FOUND, "not_found", e.getMessage());
    }

    @ExceptionHandler(SignInRequiredException.class)
    public ResponseEntity<ApiError> signInRequired(SignInRequiredException e) {
        return error(HttpStatus.UNAUTHORIZED, "sign_in_required", e.getMessage());
    }

    @ExceptionHandler(SessionEndedException.class)
    public ResponseEntity<ApiError> sessionEnded(SessionEndedException e) {
        return error(HttpStatus.UNAUTHORIZED, "session_ended", e.getMessage());
    }

    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ApiError> badRequest(BadRequestException e) {
        return error(HttpStatus.BAD_REQUEST, "bad_request", e.getMessage());
    }

    @ExceptionHandler(LanguageNotOfferedException.class)
    public ResponseEntity<ApiError> languageNotOffered(LanguageNotOfferedException e) {
        return error(HttpStatus.BAD_REQUEST, "language_not_offered", e.getMessage());
    }

    @ExceptionHandler(LanguageNotSupportedException.class)
    public ResponseEntity<ApiError> languageNotSupported(LanguageNotSupportedException e) {
        return error(HttpStatus.BAD_REQUEST, "language_not_supported", e.getMessage());
    }

    @ExceptionHandler(TooManyRunsException.class)
    public ResponseEntity<ApiError> tooManyRuns(TooManyRunsException e) {
        return error(HttpStatus.TOO_MANY_REQUESTS, "too_many_runs", e.getMessage());
    }

    @ExceptionHandler(RunnerFailureException.class)
    public ResponseEntity<ApiError> runnerFailure(RunnerFailureException e) {
        log.error("Runner failed", e);
        return error(HttpStatus.SERVICE_UNAVAILABLE, "runner_failed", e.getMessage());
    }

    @ExceptionHandler(ContentException.class)
    public ResponseEntity<ApiError> contentFailure(ContentException e) {
        log.error("Problem content is broken", e);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "content_error", e.getMessage());
    }

    private static ResponseEntity<ApiError> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(new ApiError(code, message));
    }
}
