package com.iskoeats.backend.account;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

// Provides database queries for account lookup, listing, and uniqueness checks.
public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {
    // Find a login account without treating email letter case as significant.
    Optional<UserAccount> findByEmailIgnoreCase(String email);

    // List accounts for one role with the newest records first.
    List<UserAccount> findAllByRoleOrderByCreatedAtDesc(AccountRole role);

    // Check whether another account already owns this email address.
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    // Check whether another account already owns this student number.
    boolean existsByStudentNumberAndIdNot(String studentNumber, Long id);

    // Check whether a student number is already assigned.
    boolean existsByStudentNumber(String studentNumber);
}
