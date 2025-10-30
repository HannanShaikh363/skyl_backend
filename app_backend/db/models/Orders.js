module.exports = (Sequelize, DataTypes) => {
    const orders = Sequelize.define('orders', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        collection_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'collections',
                key: 'id'
            }
        },
        factory_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'factories',
                key: 'id'
            }
        },
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'products',
                key: 'id'
            }
        },
        order_ref: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        order_type: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        specification: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        phone: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        address: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        total_qty: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        order_amount: {
            type: DataTypes.FLOAT,
            allowNull: true
        },
        techpack_file: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        design_file: {
            type: DataTypes.JSON,
            allowNull: true
        },
        size_chart_file: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM("under review", "pending", "in production", "shipped", "completed", "cancelled"),
            defaultValue: "under review"
        },
        cancel_reason: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        is_paid: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        payment_reference: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        production_video_status: {
            type: DataTypes.STRING(50),
            defaultValue: 'not requested',
        },
        production_video: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        payment_type: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },

    }, {
        underscored: true,
        timestamps: true,
    });
    orders.associate = (models) => {
        orders.belongsTo(models.users, { foreignKey: "user_id", as: "user" });
        orders.belongsTo(models.collections, { foreignKey: "collection_id", as: "collection" });
        orders.belongsTo(models.factories, { foreignKey: "factory_id", as: "factory" });
        orders.belongsTo(models.products, { foreignKey: "product_id", as: "product" });
        orders.hasOne(models.quotations, { foreignKey: "order_id", as: "quotation" });
        orders.hasMany(models.orderDetails, { foreignKey: "order_id", as: "orderDetails" });
        orders.hasOne(models.orderFeedbacks, { foreignKey: "order_id", as: "orderFeedback" });
        orders.hasOne(models.transactions, { foreignKey: "order_id", as: "transactions" });
        orders.hasMany(models.orderTrackings, { foreignKey: "order_id", as: "orderTracking" });
        orders.hasOne(models.scheduleCall, { foreignKey: "order_id", as: "schedule_call" });

    };
    return orders;
};