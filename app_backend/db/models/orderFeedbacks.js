module.exports = (sequelize,DataTypes)=>{
    const orderFeedbacks = sequelize.define('order_feedbacks',{
         id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        user_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            references:{
                model:'users',
                key:'id'
            }
        },
        order_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            references:{
                model:'orders',
                key:'id'
            }
        },
        factory_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            references:{
                model:'factories',
                key:'id'
            }
        },
        product_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            references:{
                model:'products',
                key:'id'
            }
        },
        rating:{
            type:DataTypes.FLOAT,
            allowNull:false,
        },
        review:{
            type:DataTypes.TEXT,
            allowNull:true
        }
        
    },{
        underscored: true,
        timestamps: true,
    });
    orderFeedbacks.associate= (models)=>{
        orderFeedbacks.belongsTo(models.users,{foreignKey:"user_id", as:"user"});
        orderFeedbacks.belongsTo(models.factories,{foreignKey:"factory_id",as:"factory"});
        orderFeedbacks.belongsTo(models.products,{foreignKey:"product_id",as:"product"});
        orderFeedbacks.belongsTo(models.orders,{foreignKey:"order_id",as:"order"});

    };
    return orderFeedbacks;
}