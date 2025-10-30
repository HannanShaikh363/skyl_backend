const { DataTypes } = require("sequelize");
const { sequelize } = require(".");

module.exports = (sequelize, DataTypes) => {
    const sizes = sequelize.define('sizes', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        size_name: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        size_code: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        factory_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'factories',
                key: 'id'
            }
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        rate:{
            type:DataTypes.FLOAT,
            allowNull:false,
            defaultValue:0
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    sizes.associate = (models) => {
        sizes.belongsTo(models.factories, { foreignKey: "factory_id" });
        sizes.hasMany(models.productDetails, { foreignKey: "size_id", as: "product_details" });
        
    };
    return sizes;
};