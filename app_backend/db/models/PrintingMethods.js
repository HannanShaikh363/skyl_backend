module.exports = (sequelize, DataTypes) => {
    const printingMethods = sequelize.define('printing_methods', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        method_name: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }, factory_id: {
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
        }, description: {
            type: DataTypes.TEXT,
            allowNull: true,
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    printingMethods.associate = (models) => {
        printingMethods.belongsTo(models.factories, { foreignKey: "factory_id" });
        printingMethods.hasMany(models.productDetails, { foreignKey: "printing_method_id", as: "product_details" });

    };
    return printingMethods;
};
