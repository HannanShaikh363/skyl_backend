
module.exports = (sequelize, DataTypes) => {
    const permissions = sequelize.define('permissions',{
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

    permissions.associate = (models) => {
        permissions.hasMany(models.rolePermissions, { 
            foreignKey: "permission_id" ,
            delete: "CASCADE",
            hook: true,
        });
    };


    return permissions;
}