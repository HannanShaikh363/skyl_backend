module.exports = (sequelize, DataTypes) => {
    const factoryAdmins = sequelize.define('factory_admins', {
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
        factory_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'factories',
                key: 'id'
            }
        },
        user_role:{
            type: DataTypes.ENUM("super admin","sub admin","manager", "support"),
            defaultValue: "support"       
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    factoryAdmins.associate = (models) => {
        factoryAdmins.belongsTo(models.users, { foreignKey: "user_id" ,as:"user"});
        factoryAdmins.belongsTo(models.factories, { foreignKey: "factory_id" });
    };


    return factoryAdmins;
};