package com.employeemanagement.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.employeemanagement.dto.DepartmentRequest;
import com.employeemanagement.dto.DepartmentResponse;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.security.UserPrincipal;
import com.employeemanagement.service.DepartmentService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/departments")
@Tag(name = "Departments", description = "Department directory, statistics, and CRUD operations")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Create a new department")
    public ResponseEntity<DepartmentResponse> addDepartment(@Valid @RequestBody DepartmentRequest request) {
        return new ResponseEntity<>(departmentService.addDepartment(request), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "List all departments with headcount summaries")
    public ResponseEntity<List<DepartmentResponse>> getAllDepartments() {
        UserPrincipal principal = SecurityUtils.getCurrentUser();
        return ResponseEntity.ok(departmentService.getAllDepartments(principal.isAdminOrHr()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get department details and assigned employees")
    public ResponseEntity<DepartmentResponse> getDepartmentById(@PathVariable Long id) {
        UserPrincipal principal = SecurityUtils.getCurrentUser();
        return ResponseEntity.ok(departmentService.getDepartmentById(id, principal.isAdminOrHr()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Update an existing department")
    public ResponseEntity<DepartmentResponse> updateDepartment(
            @PathVariable Long id,
            @Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.ok(departmentService.updateDepartment(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Operation(summary = "Delete an empty department")
    public ResponseEntity<Void> deleteDepartment(@PathVariable Long id) {
        departmentService.deleteDepartment(id);
        return ResponseEntity.noContent().build();
    }
}
