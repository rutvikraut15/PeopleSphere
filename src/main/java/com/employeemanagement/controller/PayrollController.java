package com.employeemanagement.controller;

import java.util.List;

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

import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.dto.PayrollBatchRequest;
import com.employeemanagement.dto.PayrollCreateRequest;
import com.employeemanagement.dto.PayrollResponse;
import com.employeemanagement.dto.PayrollStatusUpdateRequest;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.service.PayrollService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/payroll")
@Tag(name = "Payroll", description = "Internal salary calculation, payslip records, and role-restricted payroll runs")
public class PayrollController {

    private final PayrollService payrollService;

    public PayrollController(PayrollService payrollService) {
        this.payrollService = payrollService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Create an individual payroll record")
    public ResponseEntity<PayrollResponse> createPayroll(@Valid @RequestBody PayrollCreateRequest request) {
        return new ResponseEntity<>(
                payrollService.createPayroll(request, SecurityUtils.getCurrentUser()),
                HttpStatus.CREATED);
    }

    @PostMapping("/generate-batch")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Generate monthly payroll records for active employees")
    public ResponseEntity<List<PayrollResponse>> generateBatch(@Valid @RequestBody PayrollBatchRequest request) {
        return new ResponseEntity<>(
                payrollService.generateBatchPayroll(request, SecurityUtils.getCurrentUser()),
                HttpStatus.CREATED);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Update payroll payment status")
    public ResponseEntity<PayrollResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody PayrollStatusUpdateRequest request) {
        return ResponseEntity.ok(
                payrollService.updateStatus(id, request, SecurityUtils.getCurrentUser()));
    }

    @GetMapping
    @Operation(summary = "List payroll records (own payslips for EMPLOYEE, all/filtered for ADMIN/HR)")
    public ResponseEntity<PageResponse<PayrollResponse>> getPayrolls(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) Integer payYear,
            @RequestParam(required = false) Integer payMonth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(
                payrollService.getPayrollRecords(
                        employeeId, payYear, payMonth, page, size, SecurityUtils.getCurrentUser()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a specific payslip by ID")
    public ResponseEntity<PayrollResponse> getPayrollById(@PathVariable Long id) {
        return ResponseEntity.ok(
                payrollService.getPayrollById(id, SecurityUtils.getCurrentUser()));
    }
}
