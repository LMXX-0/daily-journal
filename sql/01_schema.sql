-- ============================================================
-- 每日记录（Daily Journal）数据库结构
-- 适用：MySQL 8.0+ / utf8mb4
-- 用法：mysql -u root -p --default-character-set=utf8mb4 < sql/01_schema.sql
-- 说明：01 为初始化脚本，会重建 journal_record 表（清空旧数据）
-- ============================================================

CREATE DATABASE IF NOT EXISTS `daily_journal`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `daily_journal`;

DROP TABLE IF EXISTS `journal_record`;

CREATE TABLE `journal_record` (
  `id`         VARCHAR(64)  NOT NULL                COMMENT '记录唯一 ID（uuid 或 seed-日期）',
  `date`       CHAR(10)     NOT NULL                COMMENT '记录日期，格式 YYYY-MM-DD',
  `title`      VARCHAR(200) NOT NULL DEFAULT ''     COMMENT '标题',
  `content`    MEDIUMTEXT   NOT NULL                COMMENT '正文（可含 Markdown）',
  `comment`    MEDIUMTEXT   NULL DEFAULT NULL       COMMENT 'AI 评论（与正文分离，可为空）',
  `tags`       VARCHAR(500) NOT NULL DEFAULT '[]'   COMMENT '标签，JSON 数组字符串',
  `created_at` BIGINT       NOT NULL                COMMENT '创建时间（毫秒时间戳）',
  `updated_at` BIGINT       NOT NULL                COMMENT '更新时间（毫秒时间戳）',
  PRIMARY KEY (`id`),
  KEY `idx_date` (`date`),
  KEY `idx_updated_at` (`updated_at`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='每日记录表';

DROP TABLE IF EXISTS `app_setting`;

CREATE TABLE `app_setting` (
  `k`          VARCHAR(64)  NOT NULL              COMMENT '设置键（ai / s3）',
  `v`          MEDIUMTEXT   NOT NULL              COMMENT '设置值（JSON）',
  `updated_at` BIGINT       NOT NULL              COMMENT '更新时间（毫秒时间戳）',
  PRIMARY KEY (`k`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='应用设置表';
