package com.employeemanagement.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.employeemanagement.entity.Attendance;
import com.employeemanagement.entity.enums.AttendanceStatus;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Optional<Attendance> findByEmployeeEmployeeIdAndWorkDate(Long employeeId, LocalDate workDate);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<Attendance> findByEmployeeEmployeeIdOrderByWorkDateDesc(Long employeeId, Pageable pageable);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<Attendance> findByWorkDateBetweenOrderByWorkDateDescCheckInTimeDesc(
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    List<Attendance> findByEmployeeEmployeeIdAndWorkDateBetweenOrderByWorkDateAsc(
            Long employeeId,
            LocalDate startDate,
            LocalDate endDate);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    List<Attendance> findByWorkDateBetween(LocalDate startDate, LocalDate endDate);

    long countByWorkDateAndStatus(LocalDate workDate, AttendanceStatus status);

    long countByWorkDate(LocalDate workDate);
}
