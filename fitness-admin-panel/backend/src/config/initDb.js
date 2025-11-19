const pool = require('./database');

const createTables = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        phone VARCHAR(20),
        avatar_url VARCHAR(500),
        role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('member', 'trainer', 'admin')),
        membership_status VARCHAR(20) DEFAULT 'active' CHECK (membership_status IN ('active', 'inactive', 'suspended', 'cancelled')),
        membership_type VARCHAR(50),
        membership_start DATE,
        membership_end DATE,
        fitness_goals TEXT[],
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP,
        gdpr_consent BOOLEAN DEFAULT false,
        gdpr_consent_date TIMESTAMP
      );
    `);

    // User progress tracking
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_progress (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        weight DECIMAL(5,2),
        height DECIMAL(5,2),
        body_fat_percentage DECIMAL(4,1),
        workout_streak INTEGER DEFAULT 0,
        total_workouts INTEGER DEFAULT 0,
        total_minutes INTEGER DEFAULT 0,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Workout programs
    await client.query(`
      CREATE TABLE IF NOT EXISTS workout_programs (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        difficulty VARCHAR(20) CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
        duration_weeks INTEGER,
        category VARCHAR(100),
        image_url VARCHAR(500),
        video_url VARCHAR(500),
        created_by INTEGER REFERENCES users(id),
        is_published BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Exercises within programs
    await client.query(`
      CREATE TABLE IF NOT EXISTS exercises (
        id SERIAL PRIMARY KEY,
        program_id INTEGER REFERENCES workout_programs(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        sets INTEGER,
        reps VARCHAR(50),
        duration_seconds INTEGER,
        rest_seconds INTEGER,
        video_url VARCHAR(500),
        image_url VARCHAR(500),
        order_index INTEGER,
        muscle_groups TEXT[]
      );
    `);

    // Articles/Blog posts
    await client.query(`
      CREATE TABLE IF NOT EXISTS articles (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        content TEXT NOT NULL,
        excerpt TEXT,
        featured_image VARCHAR(500),
        category VARCHAR(100),
        tags TEXT[],
        author_id INTEGER REFERENCES users(id),
        is_published BOOLEAN DEFAULT false,
        published_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        view_count INTEGER DEFAULT 0
      );
    `);

    // Nutrition plans
    await client.query(`
      CREATE TABLE IF NOT EXISTS nutrition_plans (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        calories_target INTEGER,
        protein_grams INTEGER,
        carbs_grams INTEGER,
        fat_grams INTEGER,
        meal_count INTEGER,
        diet_type VARCHAR(50),
        created_by INTEGER REFERENCES users(id),
        is_published BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Meals within nutrition plans
    await client.query(`
      CREATE TABLE IF NOT EXISTS meals (
        id SERIAL PRIMARY KEY,
        plan_id INTEGER REFERENCES nutrition_plans(id) ON DELETE CASCADE,
        meal_type VARCHAR(50),
        name VARCHAR(255) NOT NULL,
        ingredients TEXT[],
        instructions TEXT,
        calories INTEGER,
        protein INTEGER,
        carbs INTEGER,
        fat INTEGER,
        image_url VARCHAR(500)
      );
    `);

    // Fitness classes
    await client.query(`
      CREATE TABLE IF NOT EXISTS fitness_classes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        class_type VARCHAR(100) NOT NULL,
        instructor_id INTEGER REFERENCES users(id),
        duration_minutes INTEGER,
        max_participants INTEGER,
        location VARCHAR(255),
        is_virtual BOOLEAN DEFAULT false,
        virtual_link VARCHAR(500),
        image_url VARCHAR(500),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Class schedules
    await client.query(`
      CREATE TABLE IF NOT EXISTS class_schedules (
        id SERIAL PRIMARY KEY,
        class_id INTEGER REFERENCES fitness_classes(id) ON DELETE CASCADE,
        scheduled_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        recurring VARCHAR(20),
        status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
        notes TEXT
      );
    `);

    // Class bookings
    await client.query(`
      CREATE TABLE IF NOT EXISTS class_bookings (
        id SERIAL PRIMARY KEY,
        schedule_id INTEGER REFERENCES class_schedules(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'booked' CHECK (status IN ('booked', 'attended', 'cancelled', 'no_show')),
        booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(schedule_id, user_id)
      );
    `);

    // Membership plans
    await client.query(`
      CREATE TABLE IF NOT EXISTS membership_plans (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        duration_months INTEGER NOT NULL,
        features TEXT[],
        is_active BOOLEAN DEFAULT true,
        stripe_price_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Products (merchandise)
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        sale_price DECIMAL(10,2),
        sku VARCHAR(100) UNIQUE,
        category VARCHAR(100),
        stock_quantity INTEGER DEFAULT 0,
        images TEXT[],
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Orders
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        order_number VARCHAR(50) UNIQUE NOT NULL,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
        subtotal DECIMAL(10,2),
        tax DECIMAL(10,2),
        shipping DECIMAL(10,2),
        total DECIMAL(10,2) NOT NULL,
        shipping_address JSONB,
        billing_address JSONB,
        payment_method VARCHAR(50),
        payment_status VARCHAR(20) DEFAULT 'pending',
        stripe_payment_id VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Order items
    await client.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        total DECIMAL(10,2) NOT NULL
      );
    `);

    // Subscriptions
    await client.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        plan_id INTEGER REFERENCES membership_plans(id),
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'paused')),
        start_date DATE NOT NULL,
        end_date DATE,
        auto_renew BOOLEAN DEFAULT true,
        stripe_subscription_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Analytics events
    await client.query(`
      CREATE TABLE IF NOT EXISTS analytics_events (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        event_type VARCHAR(100) NOT NULL,
        event_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Media library
    await client.query(`
      CREATE TABLE IF NOT EXISTS media (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL,
        original_name VARCHAR(255),
        file_path VARCHAR(500) NOT NULL,
        file_type VARCHAR(50),
        file_size INTEGER,
        mime_type VARCHAR(100),
        uploaded_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_class_schedules_date ON class_schedules(scheduled_date);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);`);

    await client.query('COMMIT');
    console.log('Database tables created successfully');

    // Insert default admin user
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 10);

    await client.query(`
      INSERT INTO users (email, password, first_name, last_name, role, membership_status)
      VALUES ($1, $2, 'Admin', 'User', 'admin', 'active')
      ON CONFLICT (email) DO NOTHING;
    `, ['admin@fitnesshub.com', hashedPassword]);

    console.log('Default admin user created (admin@fitnesshub.com / admin123)');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

createTables();
