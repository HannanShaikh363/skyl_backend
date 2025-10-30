
module.exports = (sequelize, DataTypes) => {
    const rolePermissions = sequelize.define('role_permissions',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        role_id: {
            type: DataTypes.INTEGER,
            references:{
                model: 'roles',
                key: 'id'
            }
        },
        permission_id: {
            type: DataTypes.INTEGER,
            references:{
                model: 'permissions',
                key: 'id'
            }
        }
        
    }, {
        underscored: true,
        timestamps: true,
    });

    rolePermissions.associate = (models) => {
        rolePermissions.belongsTo(models.roles, { foreignKey: "role_id" });
        rolePermissions.belongsTo(models.permissions, { foreignKey: "permission_id" });
    };

    return rolePermissions;
}