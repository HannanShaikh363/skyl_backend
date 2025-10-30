const { Sequelize } = require(".");

module.exports = (Sequelize,DataTypes)=>{
    const orderDetails = Sequelize.define('order_details',{
        id:{
            type:DataTypes.INTEGER,
            autoIncrement:true,
            primaryKey:true
        },
        order_id:{
            type:DataTypes.INTEGER,
             allowNull:false,
            references:{
                model:'orders',
                key:'id'
            }
        },
        size_id:{
            type:DataTypes.INTEGER,
             allowNull:false,
            references:{
                model:'sizes',
                key:'id'
            }
        },color_id:{
            type:DataTypes.INTEGER,
             allowNull:false,
            references:{
                model:'colors',
                key:'id'
            }
        },fabric_type_id:{
            type:DataTypes.INTEGER,
             allowNull:false,
            references:{
                model:'fabric_types',
                key:'id'
            }
        },printing_method_id:{
            type:DataTypes.INTEGER,
             allowNull:false,
            references:{
                model:'printing_methods',
                key:'id'
            }
        },
        weight_id:{
            type:DataTypes.INTEGER,
             allowNull:false,
            references:{
                model:'weights',
                key:'id'
            }
        },
        qty:{
            type:DataTypes.INTEGER,
            allowNull:false
        }
    });
      orderDetails.associate = (models) => {
        orderDetails.belongsTo(models.orders, {
            foreignKey: "order_id",
            as: "order",
        });
        orderDetails.belongsTo(models.sizes, {
            foreignKey: "size_id",
            as: "size",
        });
        orderDetails.belongsTo(models.colors, {
            foreignKey: "color_id",
            as: "color",
        });
        orderDetails.belongsTo(models.fabricTypes, {
            foreignKey: "fabric_type_id",
            as: "fabricType",
        });
        orderDetails.belongsTo(models.printingMethods, {
            foreignKey: "printing_method_id",
            as: "printingMethod",
        });
        orderDetails.belongsTo(models.weights, {
            foreignKey: "weight_id",
            as: "weight",
        });
    };
    return orderDetails;
};