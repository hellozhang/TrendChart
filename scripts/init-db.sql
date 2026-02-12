-- 创建基金表
CREATE TABLE IF NOT EXISTS funds (
  id BIGSERIAL PRIMARY KEY,
  fund_code VARCHAR(6) UNIQUE NOT NULL,
  fund_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建分组表
CREATE TABLE IF NOT EXISTS groups (
  id BIGSERIAL PRIMARY KEY,
  group_name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建分组与基金的关联表
CREATE TABLE IF NOT EXISTS group_funds (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT REFERENCES groups(id) ON DELETE CASCADE,
  fund_id BIGINT REFERENCES funds(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, fund_id)
);

-- 创建基金周度表现表（存储最近8周数据）
CREATE TABLE IF NOT EXISTS fund_weekly_performance (
  id BIGSERIAL PRIMARY KEY,
  fund_id BIGINT REFERENCES funds(id) ON DELETE CASCADE,
  week_number INT NOT NULL,
  week_start_date DATE NOT NULL,
  week_end_date DATE NOT NULL,
  nav DECIMAL(10, 4),
  weekly_return DECIMAL(10, 4),
  recorded_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(fund_id, week_number, recorded_date)
);

-- 创建新基金表（预售/新发基金）
CREATE TABLE IF NOT EXISTS newfunds (
  id BIGSERIAL PRIMARY KEY,
  fund_code VARCHAR(6) UNIQUE NOT NULL,
  fund_name VARCHAR(255) NOT NULL,
  fund_type VARCHAR(50),
  company_name VARCHAR(255),
  issue_start_date DATE,
  issue_end_date DATE,
  fund_manager VARCHAR(255),
  expected_scale VARCHAR(100),
  status VARCHAR(50) DEFAULT 'presale',
  description TEXT,
  source_data JSONB,
  recorded_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(fund_code, recorded_date)
);

-- 创建索引
CREATE INDEX idx_funds_code ON funds(fund_code);
CREATE INDEX idx_group_funds_group_id ON group_funds(group_id);
CREATE INDEX idx_group_funds_fund_id ON group_funds(fund_id);
CREATE INDEX idx_fund_weekly_performance_fund_id ON fund_weekly_performance(fund_id);
CREATE INDEX idx_fund_weekly_performance_date ON fund_weekly_performance(recorded_date);
CREATE INDEX idx_newfunds_code ON newfunds(fund_code);
CREATE INDEX idx_newfunds_date ON newfunds(recorded_date);
CREATE INDEX idx_newfunds_status ON newfunds(status);

-- 插入示例分组
INSERT INTO groups (group_name, description) VALUES
  ('蓝筹基金', '追踪主要蓝筹基金表现'),
  ('成长基金', '追踪成长型基金表现'),
  ('消费基金', '追踪消费行业基金表现')
ON CONFLICT DO NOTHING;

-- 插入示例基金
INSERT INTO funds (fund_code, fund_name) VALUES
  ('110022', '易方达消费行业'),
  ('163402', '兴全趋势投资'),
  ('519674', '银河创新成长'),
  ('470018', '汇添富均衡增长'),
  ('000001', '华夏成长'),
  ('000021', '华夏优势增长'),
  ('161725', '招商优质成长'),
  ('110029', '易方达消费精选')
ON CONFLICT DO NOTHING;

