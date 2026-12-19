package com.employeemanagement.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.employeemanagement.dto.AttendanceActionRequest;
import com.employeemanagement.dto.AttendanceResponse;
import com.employeemanagement.dto.AttendanceSummaryResponse;
import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.service.AttendanceService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/attendance")
@Tag(name = "Attendance", description = "Daily check-in, check-out, work hours calculation, and monthly summaries")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/check-in")
    @Operation(summary = "Record employee check-in for today")
    public ResponseEntity<AttendanceResponse> checkIn(
            @Valid @RequestBody(required = false) AttendanceActionRequest request) {
        return new ResponseEntity<>(
                attendanceService.checkIn(request, SecurityUtils.getCurrentUser()),
                HttpStatus.CREATED);
    }

    @PostMapping("/check-out")
    @Operation(summary = "Record employee check-out and calculate working hours")
    public ResponseEntity<AttendanceResponse> checkOut(
            @Valid @RequestBody(required = false) AttendanceActionRequest request) {
        return ResponseEntity.ok(attendanceService.checkOut(request, SecurityUtils.getCurrentUser()));
    }

    @GetMapping
    @Operation(summary = "Get paginated attendance records")
    public ResponseEntity<PageResponse<AttendanceResponse>> getAttendanceRecords(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(attendanceService.getAttendanceRecords(
                employeeId, startDate, endDate, page, size, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/summary")
    @Operation(summary = "Get monthly attendance summary and today's check-in status")
    public ResponseEntity<AttendanceSummaryResponse> getSummary(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        return ResponseEntity.ok(attendanceService.getMonthlySummary(
                employeeId, year, month, SecurityUtils.getCurrentUser()));
    }
}
