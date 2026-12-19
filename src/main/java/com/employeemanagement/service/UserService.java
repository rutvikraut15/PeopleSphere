package com.employeemanagement.service;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.employeemanagement.dto.LoginRequest;
import com.employeemanagement.dto.LoginResponse;
import com.employeemanagement.dto.RegisterRequest;
import com.employeemanagement.dto.UserResponse;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.User;
import com.employeemanagement.exception.BusinessRuleException;
import com.employeemanagement.exception.DuplicateResourceException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.UserRepository;
import com.employeemanagement.security.UserPrincipal;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserResponse registerUser(RegisterRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new DuplicateResourceException("Username '" + username + "' is already taken.");
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with email '" + email + "' already exists.");
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .role("EMPLOYEE")
                .enabled(Boolean.TRUE)
                .build();

        User savedUser = userRepository.save(user);

        // Automatically link to an existing employee profile with matching email if unlinked
        Optional<Employee> matchingEmployee = employeeRepository.findByEmailIgnoreCase(email);
        if (matchingEmployee.isPresent() && matchingEmployee.get().getUser() == null) {
            Employee emp = matchingEmployee.get();
            emp.setUser(savedUser);
            employeeRepository.save(emp);
        }

        return toResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public LoginResponse loginUser(LoginRequest request) {
        User user = userRepository.findByUsernameIgnoreCase(request.getUsername().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid username or password"
                ));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid username or password"
            );
        }

        if (!user.isAccountEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account has been disabled. Please contact an administrator."
            );
        }

        String normalizedRole = normalizeRole(user.getRole());
        String token = jwtService.generateToken(user.getUsername(), normalizedRole);
        Long employeeId = resolveEmployeeId(user);

        return LoginResponse.builder()
                .message("Login successful")
                .userId(user.getUserId())
                .fullName(user.getFullName())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(normalizedRole)
                .employeeId(employeeId)
                .token(token)
                .expiresIn(jwtService.getExpiration())
                .build();
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(UserPrincipal principal) {
        User user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse updateUserRole(Long userId, String newRole, UserPrincipal actor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));

        if (user.getUserId().equals(actor.getUserId()) && !"ADMIN".equals(newRole)) {
            throw new BusinessRuleException("Administrators cannot downgrade their own role.");
        }

        user.setRole(newRole.toUpperCase());
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserStatus(Long userId, boolean enabled, UserPrincipal actor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));

        if (user.getUserId().equals(actor.getUserId()) && !enabled) {
            throw new BusinessRuleException("You cannot disable your own active administrator account.");
        }

        user.setEnabled(enabled);
        return toResponse(userRepository.save(user));
    }

    public UserResponse toResponse(User user) {
        return UserResponse.builder()
                .userId(user.getUserId())
                .fullName(user.getFullName())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(normalizeRole(user.getRole()))
                .enabled(user.isAccountEnabled())
                .employeeId(resolveEmployeeId(user))
                .createdAt(user.getCreatedAt())
                .build();
    }

    private Long resolveEmployeeId(User user) {
        return employeeRepository.findByUserUserId(user.getUserId())
                .or(() -> employeeRepository.findByEmailIgnoreCase(user.getEmail()))
                .map(Employee::getEmployeeId)
                .orElse(null);
    }

    private String normalizeRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank() || "USER".equalsIgnoreCase(rawRole)) {
            return "EMPLOYEE";
        }
        return rawRole.toUpperCase();
    }
}
