const { STRING } = require("sequelize");

module.exports =(Sequelize, DataTypes)=> {
    const transactions = Sequelize.define('transactions',{
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        order_id:{
            type:DataTypes.INTEGER,
            allowNull:true,
            reference:{
                model: 'orders',
                key: 'id'
            }
        },
        transaction_type:{
            type:DataTypes.STRING(50),
            allowNull:false
        },
        transaction_ref:{
            type:DataTypes.STRING(50),
            allowNull:true
        },
        amount:{
            type:DataTypes.FLOAT,
            allowNull:false
        },
        platform:{
            type:DataTypes.STRING(50),
            allowNull:true
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    transactions.associate = (models)=>{
        transactions.belongsTo(models.orders, {
            foreignKey: "order_id",
            as: "order",
        });
    };
    return transactions;
};