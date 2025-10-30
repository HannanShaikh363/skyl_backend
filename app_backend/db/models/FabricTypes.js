module.exports = (sequelize, DataTypes) => {
    const fabricTypes = sequelize.define('fabric_types', {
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
    fabricTypes.associate = (models) => {
        fabricTypes.belongsTo(models.factories, { foreignKey: "factory_id", as: "factory" });
        fabricTypes.hasMany(models.productDetails, { foreignKey: "fabric_type_id", as: "product_details" });
    };
    return fabricTypes;
};
