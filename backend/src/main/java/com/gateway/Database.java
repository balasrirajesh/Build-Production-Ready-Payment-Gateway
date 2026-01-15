// backend/src/main/java/com/gateway/Database.java
package com.gateway;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Database {
    private static final String URL = System.getenv("DATABASE_URL");

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(URL);
    }
}