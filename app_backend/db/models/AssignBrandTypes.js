const bcrypt = require("bcrypt");

module.exports = (sequelize, DataTypes) => {
    const assignBrandTypes = sequelize.define('assign_brand_types',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        brand_id:{
            type: DataTypes.INTEGER,
            references:{
                model: 'brands',
                key: 'id'
            }
        },
        brand_type_id:{
            type: DataTypes.INTEGER,
            references:{
                model: 'brand_types',
                key: 'id'
            }
        }

    }, {
        underscored: true,
        timestamps: true,
    });

    return assignBrandTypes;
}