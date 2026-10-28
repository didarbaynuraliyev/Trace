package dev.trace.problem.dto;

public record StatsResponse(int total, int available, int solved, int solvedClean, int attempted, long timeSpentSec) {
}
