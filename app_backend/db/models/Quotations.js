const { all } = require("axios");

module.exports = (Sequelize, DataTypes) => {
    const quotations = Sequelize.define('quotations', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        order_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'orders',
                key: 'id'
            }
        },
        factory_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'factories',
                key: 'id'
            }
        },
        created_by: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        quotation_ref: {
            type: DataTypes.STRING(50),
            allowNull: false,

        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        total_price: {
            type: DataTypes.FLOAT,
            allowNull: false,
            defaultValue:0
        },
        discount: {
            type: DataTypes.FLOAT,
            allowNull: false,
            defaultValue:0
        },
        add_on:{
            type:DataTypes.FLOAT,
            allowNull:false,
            defaultValue:0
        },
        shipping_cost:{
            type:DataTypes.FLOAT,
            allowNull: false,
            defaultValue:0
        },
        final_price: {
            type: DataTypes.FLOAT,
             allowNull: false,
            defaultValue:0
        },
        status: {
            type: DataTypes.ENUM("under review", "revision", "accepted","rejected"),
            defaultValue: "under review"
        },
        valid_until: {
            type: DataTypes.DATE,
            allowNull: true
        },
        customer_comment: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        admin_comment: {
            type: DataTypes.STRING(50),
            allowNull: true
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    quotations.associate = (models) => {
        quotations.belongsTo(models.users, { foreignKey: "created_by", as: "creator" });
        quotations.belongsTo(models.factories, { foreignKey: "factory_id", as: "factory" });
        quotations.belongsTo(models.orders, { foreignKey: "order_id", as: "orderData" });
        
    };
    return quotations;
};