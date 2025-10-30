const { Sequelize, DataTypes } = require("sequelize");

module.exports = (Sequelize, DataTypes) => {
    const categories = Sequelize.define('categories', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }, collection_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'collections',
                key: 'id'
            }
        },
        factory_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: "factories",
                key: 'id'
            }
        },
    }, {
        underscored: true,
        timestamps: true,
    });
    categories.associate = (models) => {
        categories.belongsTo(models.collections, { foreignKey: "collection_id" });
        categories.belongsTo(models.factories, { foreignKey: "factory_id" });
        categories.hasMany(models.products, {
            foreignKey: "category_id",
            as: "products"
        });
    };
    return categories;
};