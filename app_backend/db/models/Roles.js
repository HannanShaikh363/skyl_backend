
module.exports = (sequelize, DataTypes) => {
    const roles = sequelize.define('roles',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(25),
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
        
    }, {
        underscored: true,
        timestamps: true,
    });

    roles.associate = (models) => {

        roles.hasMany(models.users, { 
            foreignKey: "role_id",
            delete: "CASCADE",
            hook: true,
        });

        roles.hasMany(models.rolePermissions, { 
            foreignKey: "role_id",
            delete: "CASCADE",
            hook: true,
        });

    };

    return roles;
}