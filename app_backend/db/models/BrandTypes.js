const bcrypt = require("bcrypt");

module.exports = (sequelize, DataTypes) => {
    const brandTypes = sequelize.define('brand_types',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING(30),
            allowNull: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    brandTypes.associate = (models) => {
        brandTypes.belongsToMany(models.brands, { 
            through: models.assignBrandTypes,  
            foreignKey: "brand_type_id",
            otherKey: "brand_id",
            as: "brands"
        });
    };

    return brandTypes;
}