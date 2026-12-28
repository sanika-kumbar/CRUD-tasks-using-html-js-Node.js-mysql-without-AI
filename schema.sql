CREATE DATABASE IF NOT EXISTS crud_task
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE crud_task;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  firstName VARCHAR(50) NOT NULL,
  lastName VARCHAR(50) NOT NULL,
  emailId VARCHAR(254) NOT NULL,
  `password` VARCHAR(200) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY users_emailId_unique (emailId)
);
