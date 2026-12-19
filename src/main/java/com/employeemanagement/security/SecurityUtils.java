package com.employeemanagement.security;

import java.util.Optional;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.employeemanagement.entity.Employee;
import com.employeemanagement.exception.ForbiddenOperationException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.EmployeeRepository;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static UserPrincipal getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            throw new ForbiddenOperationException("No authenticated user context found.");
        }
        return principal;
    }

    public static Optional<Employee> findLinkedEmployee(
            UserPrincipal principal,
            EmployeeRepository employeeRepository) {
        Optional<Employee> byUserId = employeeRepository.findByUserUserId(principal.getUserId());
        if (byUserId.isPresent()) {
            return byUserId;
        }
        return employeeRepository.findByEmailIgnoreCase(principal.getEmail());
    }

    public static Employee requireLinkedEmployee(
            UserPrincipal principal,
            EmployeeRepository employeeRepository) {
        return findLinkedEmployee(principal, employeeRepository)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No employee profile is linked to your user account. Contact HR to link your profile."));
    }
}
