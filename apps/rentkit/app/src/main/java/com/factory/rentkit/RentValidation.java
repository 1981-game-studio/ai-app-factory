package com.factory.rentkit;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

/** Input limits shared by the UI and persistence layer. */
public final class RentValidation {
    public static final int NAME_LIMIT = 80;
    public static final int ADDRESS_LIMIT = 200;
    public static final int NOTE_LIMIT = 2000;

    private RentValidation() {}

    public static String name(String value) {
        return text(value, NAME_LIMIT, true, false, "NAME");
    }

    public static String address(String value) {
        return text(value, ADDRESS_LIMIT, false, false, "ADDRESS");
    }

    public static String note(String value) {
        return text(value, NOTE_LIMIT, false, true, "NOTE");
    }

    public static String date(String value) {
        String trimmed = text(value, 10, false, false, "DATE");
        if (trimmed.isEmpty()) return "";
        if (!trimmed.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) throw invalid("DATE");
        try {
            LocalDate parsed = LocalDate.parse(trimmed);
            if (parsed.getYear() < 1) throw invalid("DATE");
            return parsed.toString();
        } catch (DateTimeParseException e) {
            throw invalid("DATE");
        }
    }

    /** Accept empty endpoints, but reject a reversed range if both are supplied. */
    public static void dateRange(String inDate, String outDate) {
        String start = date(inDate);
        String end = date(outDate);
        if (!start.isEmpty() && !end.isEmpty() && start.compareTo(end) > 0) {
            throw invalid("DATE_RANGE");
        }
    }

    public static String phase(String value) {
        if ("IN".equals(value) || "OUT".equals(value)) return value;
        throw invalid("PHASE");
    }

    public static String status(String value) {
        if ("UNCHECKED".equals(value) || "GOOD".equals(value)
                || "DEFECT".equals(value) || "NA".equals(value)) return value;
        throw invalid("STATUS");
    }

    public static long id(long value) {
        if (value <= 0) throw invalid("ID");
        return value;
    }

    private static String text(String value, int limit, boolean required,
                               boolean multiline, String field) {
        if (value == null) throw invalid(field);
        // Validate before trimming so leading/trailing prohibited controls cannot disappear.
        for (int i = 0; i < value.length();) {
            int cp = value.codePointAt(i);
            if ((cp >= 0xd800 && cp <= 0xdfff)
                    || (Character.isISOControl(cp)
                    && !(multiline && (cp == '\n' || cp == '\r' || cp == '\t')))) {
                throw invalid(field);
            }
            i += Character.charCount(cp);
        }
        String cleaned = trimOuterSpace(value);
        if ((required && cleaned.isEmpty()) || cleaned.codePointCount(0, cleaned.length()) > limit) {
            throw invalid(field);
        }
        return cleaned;
    }

    private static String trimOuterSpace(String value) {
        int start = 0;
        int end = value.length();
        while (start < end) {
            int cp = value.codePointAt(start);
            if (!Character.isWhitespace(cp) && !Character.isSpaceChar(cp)) break;
            start += Character.charCount(cp);
        }
        while (end > start) {
            int cp = value.codePointBefore(end);
            if (!Character.isWhitespace(cp) && !Character.isSpaceChar(cp)) break;
            end -= Character.charCount(cp);
        }
        return value.substring(start, end);
    }

    private static IllegalArgumentException invalid(String field) {
        // Stable field identifiers only; never include private user input in an exception.
        return new IllegalArgumentException("INVALID_" + field);
    }
}
