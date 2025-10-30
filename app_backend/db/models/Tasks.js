module.exports = (sequelize, DataTypes) => {
    const tasks = sequelize.define('tasks', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        task_name: {
            type: DataTypes.STRING(30),
            allowNull: false,
        },
        task_description: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
        },
        start_date: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        status: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        task_type_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'task_types',
                key: 'id',
            },
        },
        repeating_availability: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        reminder: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    }, {
        underscored: true,
        timestamps: true,
    });

    tasks.associate = (models) => {
        tasks.belongsTo(models.users, {
            foreignKey: "user_id",
        });

        tasks.belongsTo(models.taskTypes, {
            foreignKey: "task_type_id",
            as: "task_type"
        });
    };

    return tasks;
};
