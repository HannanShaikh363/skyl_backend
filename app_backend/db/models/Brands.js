const bcrypt = require("bcrypt");

module.exports = (sequelize, DataTypes) => {
    const brands = sequelize.define('brands',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        user_id:{
            type: DataTypes.INTEGER,
            allowNull: false,
            references:{
                model: 'users',
                key: 'id'
            }
        },
        name: {
            type: DataTypes.STRING(30),
            allowNull: false,
        },
        description :{
            type : DataTypes.STRING(50),
        },
        phone : {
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
        logo: {
            type: DataTypes.TEXT,
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    brands.associate = (models) => {
        brands.belongsToMany(models.brandTypes, { 
            through: models.assignBrandTypes,
            foreignKey: "brand_id",
            otherKey: "brand_type_id",
            as: "types"
         });
    };


    return brands;
}