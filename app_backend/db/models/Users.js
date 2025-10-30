const bcrypt = require("bcrypt");

module.exports = (sequelize, DataTypes) => {
    const users = sequelize.define('users', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(30),
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: false,
        },
        address: {
            type: DataTypes.TEXT,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        profile_pic: {
            type: DataTypes.TEXT,
        },
        role_id: {
            type: DataTypes.INTEGER,
            references: {
                model: 'roles',
                key: 'id'
            }
        },
        otp_code: {
            type: DataTypes.STRING(7),
        },
        otp_expires_at: {
            type: DataTypes.DATE
        },
        otp_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        email_verification_token: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        email_verified_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        fcm_token: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        remember_token: {
            type: DataTypes.STRING,
            allowNull: true
        },
        is_notification: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        is_survey_completed: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        is_guest: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        wallet_amount: {
            type: DataTypes.FLOAT,
            allowNull: true
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    users.beforeCreate(async (user) => {
        user.password = await bcrypt.hash(user.password, 10);
    });

    users.beforeUpdate(async (user) => {
        if (user.changed("password")) {
            user.password = await bcrypt.hash(user.password, 10);
        }
    });

    users.associate = (models) => {
        users.belongsTo(models.roles, { foreignKey: "role_id" });
        users.hasMany(models.surveyAnswers, { foreignKey: "user_id" });
        users.hasMany(models.orders, { foreignKey: "user_id", as: "orders" });
        users.hasMany(models.orderFeedbacks, { foreignKey: "user_id", as: "orderFeedbacks" });
        users.hasMany(models.quotations, { foreignKey: "created_by", as: "quotations" });
        users.hasMany(models.walletTransactions, { foreignKey: "user_id", as: "walletTransactions" });
        users.hasMany(models.factoryAdmins, { foreignKey: "user_id", as: "factoryAdmins" });
        
        users.hasMany(models.chatWithAdmins, { foreignKey: "to", onDelete: "CASCADE", hooks: true });
        users.hasMany(models.chatWithAdmins, { foreignKey: "from", onDelete: "CASCADE", hooks: true });

        users.hasMany(models.chatWithFactory, {foreignKey: "to",as: "chat_from_factory"});
        users.hasMany(models.chatWithFactory, {foreignKey: "from",as: "chat_to_factory"});
        users.hasMany(models.chatWithFactory, {foreignKey: "assigned_user",as: "assigned_to"});
         users.hasMany(models.scheduleCall, { foreignKey: "user_id", as: "schedule_call" });

    };

    return users;
}