module.exports = (sequelize, DataTypes) => {
    const taskTypes = sequelize.define('task_types', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    }, {
        underscored: true,
        timestamps: true,
    });

    taskTypes.associate = (models) => {
        taskTypes.hasMany(models.tasks, {
            foreignKey: "task_type_id",
            as: "task_type"
        });
    };

    return taskTypes;
};
