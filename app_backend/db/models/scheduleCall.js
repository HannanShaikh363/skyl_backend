module.exports = (sequelize, DataTypes) => {
    const scheduleCall = sequelize.define('schedule_call', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        order_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'orders',
                key: 'id'
            }
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        status: {
            type: DataTypes.STRING(50),
            allowNull: false,
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    scheduleCall.associate = (models) => {
        scheduleCall.belongsTo(models.orders, { foreignKey: "order_id", as: "order" });
        scheduleCall.belongsTo(models.users, { foreignKey: "user_id", as: "user" });
    };


    return scheduleCall;
};