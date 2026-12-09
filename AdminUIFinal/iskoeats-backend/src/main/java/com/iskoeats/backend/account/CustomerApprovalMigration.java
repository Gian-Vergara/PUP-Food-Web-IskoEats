package com.iskoeats.backend.account;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

// Approves customer accounts that were created before automatic approval was enabled.
@Component
public class CustomerApprovalMigration implements ApplicationRunner {
    private final AccountService accounts;

    public CustomerApprovalMigration(AccountService accounts) {
        this.accounts = accounts;
    }

    @Override
    public void run(ApplicationArguments args) {
        accounts.approveExistingCustomers();
    }
}
