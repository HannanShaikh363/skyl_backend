module.exports = (sequelize, DataTypes) => {
    const colors = sequelize.define('colors', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        hex_code: {
            type: DataTypes.STRING(20),
            allowNull: true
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
    colors.associate = (models) => {
        colors.belongsTo(models.factories, { foreignKey: "factory_id",as:"factory" });
        colors.hasMany(models.productDetails, { foreignKey: "color_id", as: "product_details" });

    };
    return colors;
};
