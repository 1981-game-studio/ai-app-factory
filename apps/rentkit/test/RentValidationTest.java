package com.factory.rentkit;

public final class RentValidationTest {
    private static int checks;

    private static void valid(Object expected, Object actual) {
        checks++;
        if (!expected.equals(actual)) throw new AssertionError("Valid input expectation failed");
    }

    private static void invalid(Runnable test, String expected) {
        checks++;
        try {
            test.run();
            throw new AssertionError("Invalid input accepted: " + expected);
        } catch (IllegalArgumentException ex) {
            if (!expected.equals(ex.getMessage())) throw new AssertionError("Unexpected error field");
        }
    }

    public static void main(String[] args) {
        valid("집", RentValidation.name("   집  "));
        valid("🚪".repeat(80), RentValidation.name("🚪".repeat(80)));
        invalid(() -> RentValidation.name("🚪".repeat(81)), "INVALID_NAME");
        invalid(() -> RentValidation.name(""), "INVALID_NAME");
        invalid(() -> RentValidation.name("  "), "INVALID_NAME");
        invalid(() -> RentValidation.name(null), "INVALID_NAME");
        invalid(() -> RentValidation.name("a\nb"), "INVALID_NAME");
        invalid(() -> RentValidation.name("\u0000a"), "INVALID_NAME");
        invalid(() -> RentValidation.name("\ud800"), "INVALID_NAME");

        valid("", RentValidation.address(""));
        valid("a".repeat(200), RentValidation.address("a".repeat(200)));
        invalid(() -> RentValidation.address("a".repeat(201)), "INVALID_ADDRESS");
        invalid(() -> RentValidation.address("a\nb"), "INVALID_ADDRESS");
        invalid(() -> RentValidation.address(null), "INVALID_ADDRESS");

        valid("", RentValidation.note(""));
        valid("흠집\n깨짐\t확인", RentValidation.note("흠집\n깨짐\t확인"));
        valid("가".repeat(2000), RentValidation.note("가".repeat(2000)));
        invalid(() -> RentValidation.note("가".repeat(2001)), "INVALID_NOTE");
        invalid(() -> RentValidation.note("a\u0000b"), "INVALID_NOTE");
        invalid(() -> RentValidation.note(null), "INVALID_NOTE");

        valid("", RentValidation.date(""));
        valid("2024-02-29", RentValidation.date(" 2024-02-29 "));
        valid("0001-01-01", RentValidation.date("0001-01-01"));
        valid("9999-12-31", RentValidation.date("9999-12-31"));
        for (String bad : new String[]{"2025-02-29", "2026-13-01", "2026-01-00", "2026-04-31",
                "2026-1-01", "0000-01-01", "2026/01/01", "+2026-01-01", "2026-01-01T00:00"}) {
            invalid(() -> RentValidation.date(bad), "INVALID_DATE");
        }
        invalid(() -> RentValidation.date(null), "INVALID_DATE");
        invalid(() -> RentValidation.date("\n2026-01-01"), "INVALID_DATE");
        RentValidation.dateRange("", "");
        RentValidation.dateRange("", "2026-01-01");
        RentValidation.dateRange("2026-01-01", "");
        RentValidation.dateRange("2026-01-01", "2026-01-01");
        RentValidation.dateRange("2026-01-01", "2026-01-02");
        checks += 5;
        invalid(() -> RentValidation.dateRange("2026-01-02", "2026-01-01"), "INVALID_DATE_RANGE");

        for (String phase : new String[]{"IN", "OUT"}) valid(phase, RentValidation.phase(phase));
        invalid(() -> RentValidation.phase("in"), "INVALID_PHASE");
        invalid(() -> RentValidation.phase(null), "INVALID_PHASE");
        for (String status : new String[]{"UNCHECKED", "GOOD", "DEFECT", "NA"}) {
            valid(status, RentValidation.status(status));
        }
        invalid(() -> RentValidation.status("UNKNOWN"), "INVALID_STATUS");
        invalid(() -> RentValidation.status(null), "INVALID_STATUS");
        valid(1L, RentValidation.id(1));
        invalid(() -> RentValidation.id(0), "INVALID_ID");
        invalid(() -> RentValidation.id(-1), "INVALID_ID");

        System.out.println("RentValidation: " + checks + " checks passed.");
    }
}
