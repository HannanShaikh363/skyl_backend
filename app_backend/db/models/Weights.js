module.exports = (sequelize, DataTypes) => {
    const weights = sequelize.define('weights', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }, 
        factory_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'factories',
                key: 'id'
            }
        }, 
        rate: {
            type: DataTypes.FLOAT,
            allowNull: false,
            defaultValue: 0
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    weights.associate = (models) => {
        weights.belongsTo(models.factories, { foreignKey: "factory_id", as: "factory" });
        weights.hasMany(models.productDetails, { foreignKey: "weight_id", as: "product_details" });
    };
    return weights;
};
