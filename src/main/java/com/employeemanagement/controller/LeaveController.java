package com.employeemanagement.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.employeemanagement.dto.LeaveApplyRequest;
import com.employeemanagement.dto.LeaveBalanceResponse;
import com.employeemanagement.dto.LeaveResponse;
import com.employeemanagement.dto.LeaveReviewRequest;
import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.entity.enums.LeaveStatus;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.service.LeaveService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/leaves")
@Tag(name = "Leave Management", description = "Leave applications, balances, and HR/Admin approval workflows")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    @PostMapping
    @Operation(summary = "Submit a new leave request")
    public ResponseEntity<LeaveResponse> applyLeave(@Valid @RequestBody LeaveApplyRequest request) {
        return new ResponseEntity<>(
                leaveService.applyLeave(request, SecurityUtils.getCurrentUser()),
                HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "List leave requests (own for EMPLOYEE, all/filtered for ADMIN/HR)")
    public ResponseEntity<PageResponse<LeaveResponse>> getLeaves(
            @RequestParam(required = false) LeaveStatus status,
            @RequestParam(required = false) Long employeeId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(
                leaveService.getLeaves(status, employeeId, page, size, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/balances")
    @Operation(summary = "Get annual leave balances by leave type")
    public ResponseEntity<LeaveBalanceResponse> getLeaveBalances(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(
                leaveService.getLeaveBalances(employeeId, year, SecurityUtils.getCurrentUser()));
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Approve a pending leave request")
    public ResponseEntity<LeaveResponse> approveLeave(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) LeaveReviewRequest request) {
        return ResponseEntity.ok(
                leaveService.approveLeave(id, request, SecurityUtils.getCurrentUser()));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Reject a pending leave request")
    public ResponseEntity<LeaveResponse> rejectLeave(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) LeaveReviewRequest request) {
        return ResponseEntity.ok(
                leaveService.rejectLeave(id, request, SecurityUtils.getCurrentUser()));
    }

    @PutMapping("/{id}/cancel")
    @Operation(summary = "Cancel a pending leave request")
    public ResponseEntity<LeaveResponse> cancelLeave(@PathVariable Long id) {
        return ResponseEntity.ok(
                leaveService.cancelLeave(id, SecurityUtils.getCurrentUser()));
    }
}
